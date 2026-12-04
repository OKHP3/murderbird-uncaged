# Mascot evolution thread: closeout ledger

Date: 2026-11-20, landed 2026-11-22 (America/Chicago). Base reviewed: `main` at `f3c154e`; overkill-hill `main` at `c340596`.
Thread: the Claude thread that reviewed the manifesto, origin story and project page (October 25), drafted the "Forrest Gump" LinkedIn posts on MurderBird's evolution, mined the series angles, and produced the 2:28 Iron Verdict music video ([session](https://claude.ai/code/session_01XGoqf683ggwt21VrN6S1qg)).

This ledger checks every request the thread made against what now exists. It adds no modeling, no publication and no artistic acceptance, and it does not change the November 13 freeze. The November 20 session prepared it but could not push; the hub thread for this project committed it on November 22.

## Requests and disposition

| Requirement | Disposition |
|---|---|
| Review the manifesto, origin story and project page | Done October 25 from the GitHub source and the live pages. |
| LinkedIn posts on the mascot's evolution and tool stack | Done as drafts (the Run, the Leash, the Walk-On Song). Merged verbatim into the single seven-post series doc by the [orchestration thread](handoffs--orchestration-thread-closeout-2026-11-17.md). Publication is an owner action. |
| Count of posts at ~1,800 characters, media on at least three | Done: five angles, four with media. Superseded by the seven-post series and its media map. |
| Whether the series supports Forward Deployed Engineer positioning | Answered: it shows agent orchestration, budgets and provenance; evaluation frameworks and hands-on Python are the visible gaps, so the series closes on a deployment-playbook post that names evals as next work. Carried into the series doc. |
| LinkedIn video length limits | Answered from third-party spec pages (LinkedIn's own help page could not be fetched): about 15 minutes from desktop and 10 from mobile, so the 2:28 song fits. |
| Full-length MurderBird music video | Done: 2:28, 1080×1350, H.264/AAC, lyrics burned in, plus a title-card thumbnail. A verified copy is kept in the owner's private workspace. Not tracked here: promotional clips stay outside tracked files (goal.md, November 14). |
| Assess, plan, close out and archive the project's threads (November 20) | This ledger. Thread archiving is an owner action in each app. |

## Site findings raised by this thread

| Finding (October 25) | State on `main` today |
|---|---|
| Project page shared the story's share card | Resolved: its own `murderbird-uncaged-exhibit-share-1200x630.png`. |
| Hero status read "Delivery unverified" | Resolved: the hero now states v1.0 complete, v1.1 Living Plates, likeness parked. "Delivery: unknown" remains only in the site's standard status record. |
| Tool credits named GPT-5.6 SOL instead of the lead model | Resolved: the page credits Astra GPT-6 (`gpt-6-astra`), then `gpt-6.1-sol`. |
| Music credits described GarageBand as the composer | Not a site defect: the page already says original MIDI and synthesized parts, with ACE-Step 1.5 vocals. The early post draft was corrected to match. |
| Era III is "The Builder" in the story but "Advanced" in the exhibit | Kept as is. The story and the exhibit are separate canons, and the exhibit is frozen. |
| Project page `dateModified` and sitemap `lastmod` still read November 13 after the November 15 v1.1 update | Resolved 2026-11-23 by overkill-hill #265. Originally open: A source-level fix (`site-src/pages/projects/murderbird-uncaged/index.extras.html` and `sitemap.xml` to 2026-11-15, rebuild, CSP regeneration) passed every site gate on November 20 but was not pushed. Cosmetic; it does not block archiving. |

## Still open, and why

| Item | Owner | Next action |
|---|---|---|
| ~~overkill-hill project page date fix~~ | Resolved 2026-11-23 | Merged as overkill-hill [#265](https://github.com/OKHP3/overkill-hill/pull/265); see the [Copilot-extraction closeout](handoffs--copilot-extraction-thread-closeout-2026-11-23.md). |
| ~~Copilot-extraction (redesign context) closeout in overkill-hill~~ | Resolved 2026-11-23 | Merged as overkill-hill [#264](https://github.com/OKHP3/overkill-hill/pull/264). |
| Archive this thread and the project's other threads | Owner | Archive in each app. No assistant tool can archive threads. |

## Storage and alignment check, December 4

The owner asked for every artifact from this thread to be stored in GitHub or Notion, synced with Replit, and for the story and project page to agree. Checked against `main` at `8f1f208`.

- **Chat-only artifacts now stored.** The October 25 page review, the model-usage analysis and the music video's edit and specifications were only in the chat. They are now kept in [mascot-evolution-thread-artifacts-2026-10-25.md](mascot-evolution-thread-artifacts-2026-10-25.md).
- **Already stored.** The series drafts, angle registry and deployment-playbook post are in [linkedin-series--drafts-2026-11-13.md](linkedin-series--drafts-2026-11-13.md). The Replit v2 handoff written in this thread is [v2-replit-brief-2026-11-29.md](v2-replit-brief-2026-11-29.md), byte-identical to the delivered prompt apart from a final newline. The music video and thumbnail are on the owner's private Notion page for this thread. All three files were downloaded again on December 4 and matched their recorded SHA-256 values, and the two video parts rejoin to 147.77 s. That page also answers the November 16 register item H12.
- **Sitemap date.** overkill-hill [#272](https://github.com/OKHP3/overkill-hill/pull/272), opened from this thread and merged November 29, set the project page's sitemap `lastmod` to 2026-11-27 to match its `dateModified`. It is live.
- **Replit.** Replit syncs through GitHub. Its agent last pushed to `main` on December 4 at 13:22 UTC. Branch `replit/v2-materials-rebuild-20261204` holds seven commits not on `main`; that is v2 work inside the November 29 window, which closes December 6, and is left to that window. The team workspace is not visible to the Replit connector, so the workspace itself was not inspected.
- **Story and project page.** They agree. overkill-hill [#274](https://github.com/OKHP3/overkill-hill/pull/274), merged and published December 4, dates the page November 27 throughout and names Advanced as the Builder's era in the story. Draft overkill-hill #273 edits the same sentence and now conflicts with #274. It needs a rebase onto #274 or closing.

### Follow-up, later on December 4

Rechecked at 21:20 UTC against `main` at `8015a50`.

- **Music video now in GitHub.** #122 and #133 added the video and cover under `records/` with a plain-Git exception, and receipt [linkedin--iron-verdict-post-media.md](linkedin--iron-verdict-post-media.md). The earlier statement that the video stays out of tracked files is superseded. [The artifacts record](mascot-evolution-thread-artifacts-2026-10-25.md) now points there.
- **Replit is not in sync with GitHub.** Seen directly in the workspace through a browser at about 21:15 UTC. The Repl's `main` holds at least two commits that are not on GitHub (`658ffcf`, "Add fail-closed binary review package checks and fixture regressions", and `f9baaf28`), and it has not pulled today's merges (#117 through #137). Its agent was working on a task ("Catch keyboard-scroll regressions before they ship") in Free mode, so nothing was synced from outside. Next action, owner or Replit: when the active task finishes, use Sync Changes, or open a pull request from a pushed branch, so those commits are reviewed before they reach `main`.
- **Story and project page.** The live pages still agree after #274. Two owner drafts are open in overkill-hill: #273 (blocked) and #277 (stacked on #273, separating the September First Choice clip from the November First Choice · Advanced study).
