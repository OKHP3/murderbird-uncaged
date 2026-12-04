"""Lateral hip and forward/down thigh correction; exact frozen parent derivative.

Inherited upper-leg and hip meshes are changed only in this candidate. Lower
legs/feet, head, body, wings and concealed rear proxies remain exact.
"""
import hashlib
import json
import re
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
PARENT = OUT / "primary-06.blend"
PARENT_PIN = "63f03ecf51ac0343ac0c4c8a9a3f328b0a2dd3bba2b4789f37980d03f5d8d128"
DONOR_PIN = "019949c70a8aaff3314244b5fc222d9332dcaf23a24ff208576d52791395ae95"
ART_PIN = "bdeb8dae5034609a502d737afaf6e648bf6e95d95f3121b031b657c6595b84ef"
if Path(bpy.data.filepath).resolve() != PARENT or hashlib.sha256(PARENT.read_bytes()).hexdigest() != PARENT_PIN:
    raise RuntimeError("Requires exact preserved primary-06 native")
if hashlib.sha256((ROOT / "public/social-preview.png").read_bytes()).hexdigest() != ART_PIN:
    raise RuntimeError("Owner authority art changed")
if any((OUT / ("primary-07"+s)).exists() for s in (".blend", ".glb")):
    raise RuntimeError("Preserve existing candidates; do not overwrite")
scene = bpy.context.scene
pattern = re.compile(r"\b(left|right) (hip|upper|embedded thigh)\b")
transforms, pivots = {}, {}
for label, side in (("left", -1), ("right", 1)):
    old_hip = Vector((side*.165, .105, .865))
    knee = Vector((side*.167, .01, .59))
    new_hip = Vector((side*.36, .15, 1.04))
    old_axis, new_axis = old_hip-knee, new_hip-knee
    old_frame = old_axis.to_track_quat("Z", "Y").to_matrix().to_4x4()
    new_frame = new_axis.to_track_quat("Z", "Y").to_matrix().to_4x4()
    stretch = Matrix.Diagonal((1.45, 1.45, new_axis.length/old_axis.length, 1))
    transforms[(label, "upper")] = (
        Matrix.Translation(knee) @ new_frame @ stretch @
        old_frame.inverted() @ Matrix.Translation(-knee))
    transforms[(label, "hip")] = (
        Matrix.Translation(new_hip) @ Matrix.Scale(1.65, 4) @ Matrix.Translation(-old_hip))
    pivots[label] = {"oldHip": list(old_hip), "newHip": list(new_hip),
                     "kneeUnchanged": list(knee),
                     "upperAxisLengthRatio": new_axis.length/old_axis.length}
changed = []
counts = {side: {"hip": 0, "upper": 0} for side in ("left", "right")}
for ob in scene.objects:
    if ob.type != "MESH" or ob.get("v2_region") != "legs-feet":
        continue
    source = str(ob.get("source_object", ""))
    match = pattern.search(source)
    if not match:
        continue
    side, part = match.groups()
    kind = "hip" if part == "hip" else "upper"
    matrix = transforms[(side, kind)]
    ob.data.transform(matrix)
    ob.data.update()
    ob["v2_leg_attachment"] = "lateral hip" if kind == "hip" else "forward/down flank thigh"
    ob["anatomical_side"] = side
    counts[side][kind] += 1
    changed.append({"name": ob.name, "source_object": source, "side": side,
                    "kind": kind, "matrix": [list(row) for row in matrix]})
if any(counts[s][k] == 0 for s in counts for k in ("hip", "upper")):
    raise RuntimeError("Missing a side or inherited upper-leg group")
if counts["left"] != counts["right"]:
    raise RuntimeError("Unexpected asymmetric inherited inventory")
for ob in scene.objects:
    if ob.type == "MESH":
        ob["v2_stage"] = "primary-07: lateral hip/thigh silhouette; NOT ACCEPTED"
scene["v2_stage"] = "primary-07: UNREVIEWED; side-mounted hip and forward/down thigh"
scene["v2_owner_direction"] = "Legs do not plug into underside; lateral mid-height hips, forward/down flank thighs"
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "primary-07.blend"), compress=True)
bpy.ops.object.select_all(action="DESELECT")
objects = [o for o in scene.objects if o.type == "MESH"]
for ob in objects:
    ob.select_set(True)
bpy.context.view_layer.objects.active = objects[0]
bpy.ops.export_scene.gltf(
    filepath=str(OUT / "primary-07.glb"), export_format="GLB", use_selection=True,
    export_animations=False, export_cameras=False, export_lights=False,
    export_extras=True, export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files = []
for p in (OUT / "primary-07.blend", OUT / "primary-07.glb"):
    files.append({"path": str(p.relative_to(ROOT)), "bytes": p.stat().st_size,
                  "sha256": hashlib.sha256(p.read_bytes()).hexdigest()})
candidate = {"schemaVersion": 1, "id": "forms-primary-07",
             "label": "Lateral hips and flank thighs 07 — UNREVIEWED / NOT ACCEPTED",
             "era": "builder", **files[1], "source": "v2/model/blockout/build-primary-07.py",
             "transform": "identity", "pose": "Static native default frame 0; no animation"}
(OUT.parent / "primary-07.json").write_text(json.dumps(candidate, indent=2)+"\n")
receipt = {
    "status": "UNREVIEWED / silhouette continuation gate NOT CLEARED",
    "files": files, "donorSha256": DONOR_PIN,
    "parentInput": {"path": str(PARENT.relative_to(ROOT)), "sha256": PARENT_PIN},
    "visualAuthority": {"path": "public/social-preview.png", "sha256": ART_PIN,
                        "precedence": "Image wins over text"},
    "sourceSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
    "meshCount": len(objects), "nativeFrame": scene.frame_current,
    "pivots": pivots, "transformedCounts": counts, "transformedObjects": changed,
    "preserved": ["Head", "Breast/neck", "Wings", "Concealed pelvis/bustle",
                  "Knees, lower legs and feet", "No tail", "Diagnostic materials",
                  "Identity roots and frozen cameras"],
    "limitations": ["Inherited hip/thigh meshes affinely posed, not engineered joint assemblies",
                    "No rig, working mechanics, force, balance, fitment or motion claim",
                    "Hip/thigh partly occluded by existing smooth shield blockouts",
                    "No breast/wing layers, seam, era finish or likeness acceptance"]}
(OUT / "primary-07-build.json").write_text(json.dumps(receipt, indent=2)+"\n")
print("PRIMARY_RECEIPT_WRITTEN", OUT / "primary-07-build.json", flush=True)
