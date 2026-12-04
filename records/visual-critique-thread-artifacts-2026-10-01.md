# Visual critique thread: artifacts as delivered

The four deliverables this Claude thread produced in chat, kept verbatim. Its closeout ledger, [handoffs--visual-critique-thread-closeout-2026-11-17.md](handoffs--visual-critique-thread-closeout-2026-11-17.md), records what happened to each one. These are historical records, not current direction. The current direction lives in the root `goal.md`.

| # | Date | Artifact | Later disposition |
|---|---|---|---|
| 1 | 2026-10-01 | Independent bounded visual critique, V38 neutral model against candidate 03 | Bill guidance corrected 2026-11-17 to follow the pinned July head reference (deep, strongly hooked bill). Neck and low-head findings stand. |
| 2 | 2026-10-01 | Reorientation memo: screen-quality VFX likeness, not an engineering model | Adopted as the October 1 operative mandate in `goal.md` |
| 3 | 2026-10-01 | Redirection prompt for ChatGPT | Its gates (same-camera comparisons, two-iteration stop, budget per milestone) appear in the October milestone plan |
| 4 | 2026-11-11 | State assessment and course to completion | Executed in other threads: v1.0 (2026-11-13), Living Plates v1.1 (2026-11-14 and 15), website update, November 16 audit |

Image revisions reviewed in artifact 1, both at commit `86e4b67e` (2026-10-01): target `assets/img/library/murderbird-unified-master-candidate-03-2026-09-06.png` and model `assets/audit/whole-character-v38/facial-fit01/attempt02/candidate-full-bird-three-quarter.png`. After the November 19 flatten, those paths are reachable through the tag `archive/pre-flatten-2026-11-19`.

---

## 1. Visual critique (2026-10-01)

**Viewed:** Yes, both. I downloaded each PNG (target 1536x1024, model 1200x1200) and inspected them directly. The target is a painted render in a workshop scene. The model is a neutral gray clay-style render. This is a proposal, not owner acceptance.

**Top three structural differences (geometry unless noted)**

| # | Difference | Target | Current model |
|---|---|---|---|
| 1 | Neck and head mass | Neck is nearly absent. The head sits low and heavy on the shoulders, with a feathered-plate crest, a brow plate and a short, deeply hooked beak. | Long, thin cylindrical neck and a small head. The beak is long and open, so it reads as a hornbill or toucan. This is the biggest likeness break. |
| 2 | Torso silhouette and wing integration | Deep, barrel-shaped body. The compact wing is a large, rounded, overlapping-scale shield sitting forward on the shoulder, and it carries the silhouette. | Round ball torso. The wing is thin and fragmented, with gaps and floating shards at its lower edge, so it doesn't read as a shield. |
| 3 | Breast construction | Irregular, layered, riveted plates that overlap and vary in size, with an exposed mechanical seam running through the chest. | Regular brick-grid cuirass on a smooth sphere. |

**Color and lighting only, not geometry:** the verdigris and rust patina, the orange eye, the dark moody key light, and the gray clay shading. The target's depth of read comes largely from ambient occlusion and overlap shadows, which the flat clay render can't show.

**Single highest-value next change:** shorten and thicken the neck, lower the head into the shoulders, and recut the beak to a shorter, steeper hook. It's cheap, it changes the silhouette more than any plate work, and the model currently fails at thumbnail scale.

> Correction, 2026-11-17: "short" described candidate 03 only. The pinned July reference governs head identity and shows a deep, long, strongly hooked bill.

**Breast alternative: shingle layering instead of a gridded shell**
Don't subdivide one smooth surface into tiles. Build a thin, dark under-body that sits slightly inside the torso, then lay plates over it as independent overlapping shingles, like roof tiles.

- Work in rows from the belly up, so each upper row overlaps the one below it by 25 to 40 percent.
- Give each plate its own random pitch of a few degrees, with sizes varying by roughly 30 percent.
- Let plate edges lift off the body, so the silhouette breaks and shows the dark gaps between plates.
- Cut one asymmetric seam down the chest, with a rivet strip and an exposed linkage, to break the symmetry.
- Make a few plates deliberately larger, as hero plates at the shoulder and keel.

Unlike plate-count changes, this works on layering, overlap and silhouette, which are what produce the target's armored look.

---

## 2. Reorientation memo (2026-10-01)

**Executive summary**

- Your instinct is right. Judging from the two renders I saw, the effort is optimizing for part-level correctness and not for what a camera sees.
- Manufacturability (watertight parts, individual plates, real joints) buys you nothing on screen. Film and game assets fake most of it.
- In the target image, the likeness comes from silhouette, proportion, overlap shadows and surface shading. Geometry is a small share of that.
- The model's biggest misses were proportion (neck, head, beak) and a smooth breast. Those are silhouette problems, and plate-count work can't fix them.

**Options**

| Option | What it is | Tradeoff |
|---|---|---|
| A. Keep the engineering model | Per-part, printable geometry | Slow and expensive, and wrong target for your goal |
| B. VFX hero-asset pipeline | Sculpted base mesh, displacement and normal maps for plate detail, scattered shingles, painted PBR textures, simple rig | Fast to iterate, looks right at the camera, not buildable |
| C. Image-guided hybrid | Low-poly proxy for pose and camera, then AI image or video generation conditioned on that proxy for the final look | Fastest to convincing frames, but weaker consistency across shots and less control |

**Recommendation:** B, with C as a supplement. Build one hero asset that holds up from two or three fixed camera angles, with the detail carried by textures and shading. Silhouette is the acceptance gate, and the proportion fixes come before any surface work.

**Risks and mitigations:** chasing one view (lock two or three hero cameras); another runaway token burn (budget per milestone, stop at the gate); metrics that don't measure likeness (same-camera side-by-side against the target); restarting the pipeline (keep head and leg work as reference or kitbash parts).

---

## 3. Redirection prompt for ChatGPT (2026-10-01)

```
DIRECTION RESET: MurderBird

Stop. Read this fully before touching anything.

THE GOAL HAS BEEN MISSTATED
The goal is a convincing screen-quality replica of the target image, in the sense of film, TV or game CG. It is not a buildable engineering model. Nothing needs to be printable, watertight, individually manufacturable or mechanically valid.

If it looks right to a camera, it is right. If it passes a part-count test and looks wrong, it fails.

WHAT STOPS NOW
- Per-part engineering geometry for its own sake
- Plate-count increases as a measure of progress
- Test-count and audit-count reports as evidence of progress
- Any claim of improvement without a same-camera side-by-side render against the target

WHAT AN INDEPENDENT REVIEW FOUND
An independent visual critique compared the target (murderbird-unified-master-candidate-03) with your latest neutral model (candidate-full-bird-three-quarter). Findings, geometry only:

1. Neck and head: the target has almost no neck. The head sits low and heavy on the shoulders, with a feathered-plate crest, a brow plate and a short, steeply hooked beak. Your model has a long, thin cylindrical neck, a small head and a long open beak. It reads as a hornbill or toucan. This is the biggest likeness failure.
2. Torso and wing: the target has a deep barrel body. The compact wing is a large, rounded, overlapping-scale shield sitting forward on the shoulder, and it carries the silhouette. Yours is a round ball with a thin, fragmented wing that has gaps and floating shards.
3. Breast: the target has irregular, layered, riveted plates of varying size, with an asymmetric seam. Yours is a regular brick grid on a smooth sphere. More plates in the same grid will not fix this.

Color and lighting only, not geometry: verdigris and rust patina, orange eye, dark key light, gray clay shading. Do not spend geometry budget on these. Handle them in materials and lighting.

NEW METHOD
1. Silhouette first. Fix neck, head height and beak hook before any surface work. Judge by black-fill silhouette against the target at thumbnail size.
2. Breast and wing as shingle layering: a thin dark under-body, with plates laid over it as overlapping rows from the belly up. Overlap 25 to 40 percent, random pitch of a few degrees, size variation around 30 percent, lifted edges that break the silhouette, a few oversized hero plates at shoulder and keel, one asymmetric chest seam with rivet strip and exposed linkage.
3. Fine detail through normal and displacement maps, not modeled parts.
4. Surface through painted PBR materials, edge wear and ambient occlusion.
5. Hidden or distant mechanics are faked. Only what the camera sees gets built.

ACCEPTANCE GATE
Fix 2 or 3 hero camera angles taken from the target image. Every milestone is judged only by a same-camera side-by-side render against the target, on three questions: does the silhouette match, do the proportions match, does the layering read.

Do not report test counts. Show renders.

BUDGET AND STOP RULES
- Set a token and time budget per milestone before starting
- Stop at the end of each milestone and show the side-by-side
- If two consecutive iterations do not visibly improve the side-by-side, stop and report instead of continuing

FIRST RESPONSE (no building yet)
Reply with only:
1. Your restatement of the goal in two sentences
2. What in the current repo pipeline you propose to keep, kitbash or discard
3. The milestone plan with budget per milestone
4. The camera angles you propose to lock
5. Any assumption you are making, labeled

Do not begin modeling until I approve the plan.
```

---

## 4. State assessment and course to completion (2026-11-11)

**Executive summary**

- The work was nearly finished, but the definition of done was open-ended: `goal.md` closed the track only on owner artistic sign-off, with 59 of 62 tasks open, 122 unscored criteria and likeness marked UNMET.
- No modeling had happened since October 23. The three merges after that were LFS and CI plumbing.
- The live exhibit, folio, CG viewer and song all responded, but Pages served revision `914956e` (October 23) while `main` was at `5306947` (November 10).
- The published retained04 candidate read as the character in body, shingle layering, legs and feet. The head was the remaining gap: a pale helmet cap, a blunt bill with no hook and a thin exposed neck.
- The project page was stale (dated September 27, "Delivery: unknown", reusing the story's share image).
- Loose ends: five unmerged `codex/` branches, four Dependabot branches and the Era III naming conflict (Builder in the story, Advanced in the exhibit).

**Options**

| Option | What it means | Tradeoff |
|---|---|---|
| A. Close as-is | Accept retained04 and V37 as v1.0 | Fastest, head stays weak |
| B. One capped head pass, then close | The connected-head packet already specified (45 min, 500K tokens, two attempts) | Small spend on the biggest likeness gap |
| C. Resume the full backlog | 59 tasks, animation, mechanics | How the 7B tokens happened |

**Recommendation:** B, with the closing decision written down in advance so the project closes after that pass whatever the result.

**Course to done:** decide and record the final scope in `goal.md`; run the capped head pass judged by same-camera side-by-side; merge or close the open branches, republish Pages at `main`, tag v1.0.0 and reword the README; update the project page (date, status, share image, era naming); post the LinkedIn series; write one closeout record to the repo and Notion, then archive the Replit app and the Claude threads.

**What happened:** the owner closed at v1.0 on November 13 with likeness parked, replaced the head pass with Living Plates (v1.1, November 14 and 15), and the project page was updated November 15 and marked final at v1.1 on November 27. See the ledger for the full record.
