# Lateral hips and forward/down thighs — checkpoint 07

**Not accepted; superseded for investigation:** the owner explicitly unfroze
torso, wings, knees and lower legs for Checkpoint 08. Its two drafts and failed
continuation result are recorded in
[`revision-08-checkpoint.md`](revision-08-checkpoint.md).

**UNREVIEWED / silhouette continuation gate NOT CLEARED. Task incomplete.**
Breast/wing layering, lifted edges, asymmetric seam and surface handoff remain
unbuilt. Repeating a specification is not treated as an approval selection.

## Owner correction and bounded implementation

The [consolidated spec](owner-physiology-spec.md) now explicitly states that
legs must not plug into the underside. Heavy lateral hip pivots sit roughly
mid-height and behind center; thick mechanical thighs run forward/down along
the flanks, partly under plates, to knees under the front belly.
`public/social-preview.png` remains authoritative over prose.

Only inherited hip and upper-thigh geometry was changed from checkpoint 06:

- Hip pivot centers moved from native (±0.165, +0.105, 0.865) to
  (±0.36, +0.15, 1.04) m, with hip housing geometry enlarged 1.65×.
- Knee centers stay (±0.167, +0.01, 0.59) m. Each thigh is posed between that
  retained knee and the new lateral hip, so it runs forward/down and inward.
  Transverse scale is 1.45×; axial extension follows the new endpoint distance.
- Per side, 31 hip meshes and 55 upper-thigh meshes are transformed.
  All 426 remaining leg/foot meshes are exactly unchanged.
- Head, breast/neck, shields, concealed pelvis/bustle, materials, native roots
  and camera locks are unchanged. No tail is added.

These are static affine edits to inherited visible geometry, **not new
engineered mechanisms, joint constraints, rigging or functional articulation**.
No load, balance, thrust, motor, collision, fitment or gait calculation.

**Visible judgment:** the lateral pivot now appears alongside the lower shield,
with a diagonal thigh path to the retained knee instead of only a leg emerging
from the underside. The upper thigh is enlarged but remains partly buried in
the smooth body/shield blockouts; its exposed rods still read slender. Final
plate coverage, connections and mechanism intersections are unresolved.
This demonstrates attachment direction, not finished anatomy or likeness.

## Frozen candidate

Generator: `build-primary-07.py`; loading contract: `primary-07.json`.
The build receipt pins exact source bytes, parent native, original donor,
authority art, transformed object names and all transformation matrices.
Existing candidates are never overwritten.

| File beneath `v2/model/blockout/outputs/` | Bytes | SHA-256 |
|---|---:|---|
| `primary-07.blend` | 5324707 | `d7fefe5838d5fc4bf3f48518f6063bd928add07fe965af07357c0f5a0b32136e` |
| `primary-07.glb` | 19113340 | `6a914eb633c547de2a98ffbf1b5cbdfd1525122524f066356b4c73f0760f6f43` |

Editable sources remain beside excluded native/GLB/evidence outputs.
These workspace binaries are not an external backup. Previous sources,
donors, original authority art, shared locks and v1.1 are preserved.

## Fixed comparison evidence

Capture: `v2/compare/outputs/forms-primary-07/`, receipt SHA-256
`2a0bb84ac42fc07c2820dbeb902ccc9e6930345f3a72d097968d81672f2a35d2`.
All eight full-bird angles, both neutral/exhibit lights, three hero/reference
directions under both lights and all six regional pairs are retained.

`assemble-hip-checkpoint.mjs` creates six before/after sheets:

- `outputs/hip-07-hero.png`: locked reference / 06 / 07, both lights.
- `outputs/hip-07-eight-angle-neutral.png`.
- `outputs/hip-07-eight-angle-exhibit.png`.
- `outputs/hip-07-regions-neutral.png`.
- `outputs/hip-07-regions-exhibit.png`.
- `outputs/hip-07-flanks.png`: both side views, both lights, same supplemental
  normalized crop `[0.23, 0.38, 0.48, 0.32]` of each unchanged full-camera render.

The supplemental crop exposes the changed hip region, which the frozen leg
ROI does not fully cover. It is **not a modified shared ROI, a scoring mask or
a new calibrated camera**. Full-bird views take precedence. Other fixed ROIs
remain unsegmented and can include background/neighbors or clip anatomy.

## Verification

| Check | Result |
|---|---|
| `node v2/model/blockout/check-revision.mjs 07` | PASS: exact source/donor/parent/output pins, static export and frozen camera contract |
| `check-native.py` | PASS: preserved blockout shells closed/manifold with positive volumes; ground/side checks |
| `check-hip-change.py` | PASS: all 701 mesh topologies checked; exact declared hip/thigh transforms and zero off-region vertex changes |
| Python compilation / assembler syntax | PASS |
| Frozen `verify-evidence.mjs` | PASS: 47 output hashes, 22 views, twelve CSV rows and exact reload camera/projection/PNG |
| Six comparison-sheet hashes | PASS |
| Managed preview screenshot | PASS: reference and candidate visible with full bird |
| Root build / literal v1.1 byte parity / hardware performance | NOT RUN; no runtime edits, downstream scope |
| Working articulation / fitment / balance | NOT IMPLEMENTED / outside scope |
| Breast/wing layers / seam / finished physiology / likeness | NOT COMPLETE / not accepted |

Receipts beneath `outputs/`:

| Receipt | SHA-256 |
|---|---|
| `primary-07-build.json` | `0efdae4fbbd6bc340edf2de61f5650ca62683bef28368a568782e55ad31dda2e` |
| `primary-07-native-check.json` | `9aef8b4f6c967d9e54ae7c7416d7d5fe1b3395ee8968e6ec3fb1b22a58ac6634` |
| `primary-07-regional-check.json` | `43f5806dd35820f4a6a4697f2e928457c9b9f56f6646c9ca58ca09b7b8b6f8c6` |
| `hip-07-panels.json` | `98d7055ec3c8725a410ec4801f1d3990e021e1f0e59761ba40acb20e72ac7b8a` |

Preview rendered successfully with software-WebGL warnings and a resource 404;
the warnings are not a hardware-performance pass. Reference cameras remain
approximate. The temporary comparison workflow is removed after capture and
the original root workflow configuration is unchanged. Existing port metadata
was already disclosed. Actual mode/billed use is unknown; no upgrade action.

No LFS, publication, source donor edits, runtime changes, merge or push.
Existing downstream work covers surfaces/viewer/final QA, so no duplicate
follow-up suggestions. This bounded correction responds to new explicit owner
direction; it is not permission for unattended silhouette iteration.

**Next:** owner reviews the lateral hip/thigh arrangement before layering.
Continuation is not final likeness or engineering acceptance.
