# Mascot evolution thread: artifacts as delivered

The chat-only deliverables of the Claude thread that reviewed the site pages, drafted the Forrest Gump series and built the Iron Verdict music video. Its closeout ledger, [handoffs--mascot-evolution-thread-closeout-2026-11-20.md](handoffs--mascot-evolution-thread-closeout-2026-11-20.md), records what happened to each one. These are historical records, not current direction.

| # | Date | Artifact | Later disposition |
|---|---|---|---|
| 1 | 2026-10-25 | Review of the manifesto, origin story and project page against the thread's account | Site findings resolved or kept by decision (see the ledger). Content findings were carried into the series drafts. |
| 2 | 2026-10-25 | Model-usage and token analysis behind "the manager cost more than the crew" | Used in the Leash post and the music video graphics |
| 3 | 2026-10-25 | Iron Verdict music video: edit, graphics and specifications | Video and cover stored in this repository since December 4 as `linkedin--iron-verdict-music-video.mp4` and `linkedin--iron-verdict-thumbnail.png` (#122, #133), with the receipt in [linkedin--iron-verdict-post-media.md](linkedin--iron-verdict-post-media.md). The owner's private Notion page for this thread keeps the two-part archive. |

Stored elsewhere in this repository, not repeated here: the Run, Leash and Walk-On Song drafts, the angle registry and the deployment-playbook post are in [linkedin-series--drafts-2026-11-13.md](linkedin-series--drafts-2026-11-13.md). The Replit v2 handoff is [v2-replit-brief-2026-11-29.md](v2-replit-brief-2026-11-29.md).

---

## 1. Page review (2026-10-25)

Read from the GitHub source of all three pages, with live pages spot-checked.

| Page | Purpose | Material the series used |
|---|---|---|
| Manifesto (published 2025-02-01) | Doctrine: Ralph v0.0 → Vyrle v1.0 → Jamie v2.0, then twelve principles | The three sigil prompt iterations from crow to terror bird; "The first output is ore, not steel"; "The MurderBird is not cute. It is the part of the forge that watches the output and asks whether the system actually held." |
| What the Water Kept (published 2026-09-05) | Three-era origin story: Maker, Mechanic, Builder | Iron Verdict player, the First Choice clip as a story beat, the name's first appearance in an expense book, "Find what doesn't hold." |
| MurderBird: Uncaged (updated 2026-09-27 at review time) | Production journal: art, motion, music, encounter | "It started with better pictures. Then the bird needed to move." and "One experiment kept opening the next door." |

Differences between the owner's account and the pages:

| Owner's account | Pages at review time | Resolution |
|---|---|---|
| The lead thread was Astra (gpt-6-astra) from about September 4 | The tool table credited GPT-5.6 SOL | Page corrected to credit gpt-6-astra, then gpt-6.1-sol |
| The Apple Music connector set the taste baseline | "I used my Apple Music favorites" | Connector detail kept in the post |
| GarageBand wrote the soundtrack | Original MIDI and synthesized parts; GarageBand gave a second rendering; ACE-Step 1.5 sang | Post corrected to match the page |
| Story detail was needed to sharpen the images | Not stated on any page | Kept as the owner's account in the post |
| The first image came from weaker models | The manifesto records three iterations, crow to raptor | Used as the series opener |

## 2. Model-usage analysis (2026-10-25)

Source: the owner's plan-usage screenshots (Work and Codex agentic tasks; Chat excluded) and account profile card, read on 2026-10-25. Shares are of plan usage and credits, not tokens.

| Window | Leading model | Share |
|---|---|---|
| Jul 28 – Aug 26 (30 days) | gpt-5.6-terra | 64% (luna 20.4%, sol 14%) |
| Aug 24 – 30 | gpt-5.5 / gpt-5.6-terra | 41.8% / 33.4% |
| Aug 31 – Sep 6 | gpt-6-astra | 80.2% |
| Sep 7 – 13 | gpt-6-astra | 90.6% |
| Sep 14 – 20 | gpt-6-astra | 94.0% |
| Sep 21 – 27 | gpt-6-astra | 93.7% |
| Sep 28 – Oct 4 | gpt-6-astra, gpt-6.1-sol arriving | 80.2% / 14.3% |
| Oct 5 – 11 | gpt-6.1-sol | 72.2% (astra 17.2%) |
| Oct 12 – 18 | gpt-6.1-sol | 92.9% |
| Aug 27 – Sep 25 (30 days) | gpt-6-astra | 87.8%; all worker models together about 12% |

Account totals on 2026-10-25: 44.6B lifetime tokens, 2.7B peak day, 36h 18m longest task, 128-day streak. The owner estimated about 7B tokens for the MurderBird work. The repository's own budget records ([cg-next-goals.md](cg-next-goals.md), MB-T062) logged 222,110,571 tokens and two per-worker overruns for one series, and warn against claiming billed cost from cache-inclusive counters.

Findings: Astra appears September 4 to 5 and leads through early October. gpt-6.1-sol takes over in October. The busiest days match the repository (September 5 to 6 for the v2 artwork and story; September 26 to 27 for the repository split and exhibit). The lead model, not the cheaper crew, carried most of the cost.

## 3. Iron Verdict music video (2026-10-25)

A full-length lyric video for LinkedIn: 2:28 (147.77 s), 1080x1350, 30 fps, H.264 with AAC 192k, lyrics burned in, with a title-card thumbnail.

| Section | Time | Picture |
|---|---|---|
| Intro | 0:00–0:10 | 2025 sigil, then the IRON VERDICT title card |
| Verse 1 | 0:10–0:22 | Story stills: the Maker, the cistern, the heart |
| Chorus 1 | 0:22–0:41 | First Choice clip, second-generation frontal artwork, character study |
| Verse 2 | 0:41–0:56 | The Mechanic, then the untextured Blender study ("From picture to parts") |
| Bridge | 0:56–1:15 | The Builder, then an exhibit close-up |
| Chorus 2 | 1:15–1:33 | Exhibit footage: one inherited body, three ways to move |
| Instrumental | 1:33–1:54 | Five animated graphics: the route (image, lore, video, song, app), the token heatmap with the 128-day streak, account totals, the 87.8% against about 12% split, which tool did which job |
| Chorus 3 | 1:54–2:12 | Montage cut every 2.25 s |
| Outro | 2:12–2:28 | "What remains", then the end card with overkillhill.com, credits and the AI-sung vocal credit (ACE-Step 1.5) |

Sources: Iron Verdict v3 full song and lyrics from the exhibit; the First Choice clip; the three-era, structural and exterior exhibit recordings; the September 6 unified candidate stills, the second-generation frontal artwork and the 2025 sigil. Lyric timing came from a speech-recognition pass over the vocal and was checked frame by frame. Frames were composited in Python and encoded with FFmpeg, with captions rendered by libass. Fonts: Saira Stencil One, IBM Plex Mono, Fraunces, Inter.

| File | Bytes | SHA-256 |
|---|---|---|
| `iron-verdict-music-video.mp4` (canonical) | 34,155,127 | `92b3fb1d28ceb1ace52da702f001d8c6cfcbcdb5a5eded2c53b38911ebf9da75` |
| `iron-verdict-thumbnail.png` | 328,783 | `90b1bf905690ffe1445ece7df8a2b550ac12a3af68f692f563e20c0bc7663412` |

The private copy is stored as two parts (`part0` `6d7e9689…`, `part1` `80347b50…`) that rejoin to 147.77 s. It was last re-verified on 2026-12-04. A November 20 re-send (`853ced11…`, 34,161,927 bytes) is a later re-encode of the same cut, not the original.

The GitHub copy (#122) is the two parts rejoined by stream copy with `+faststart`: 34,156,052 bytes, SHA-256 `2a19a184f3b69fae31483e30f4c43897822c8abb5b1f4695c1276015447c4e35`. Its receipt shows every decoded video frame and every AAC packet payload matches the archived parts. The single original file (`92b3fb1d…`) was not available for direct comparison.
