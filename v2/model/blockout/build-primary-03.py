"""Targeted neck-length correction from the immutable second checkpoint.

blender --background --disable-autoexec \
  v2/model/blockout/outputs/primary-02.blend --python-exit-code 1 \
  --python v2/model/blockout/build-primary-03.py

No camera/root scaling, torso/wing replacement, head reshaping or donor edits.
"""
import hashlib
import json
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
PARENT = OUT / "primary-02.blend"
PARENT_PIN = "87d861d734212ad3bcdb0031ebac5ffe84621f2e51fdec4d135352875841ae02"
DONOR_PIN = "019949c70a8aaff3314244b5fc222d9332dcaf23a24ff208576d52791395ae95"
if Path(bpy.data.filepath).resolve() != PARENT or hashlib.sha256(PARENT.read_bytes()).hexdigest() != PARENT_PIN:
    raise RuntimeError("Requires exact preserved primary-02 native")
if any((OUT / ("primary-03" + suffix)).exists() for suffix in (".blend", ".glb")):
    raise RuntimeError("Preserve existing iteration; do not overwrite")

RISE = .18
FORWARD = -.035
BASE = 1.34
TOP = 1.69
OWNER = "The neck is too short looks like the head is directly on the breast bone"


def weight(z):
    t = max(0, min(1, (z - BASE) / (TOP - BASE)))
    return t*t*(3 - 2*t)


body = next(o for o in bpy.context.scene.objects if o.get("v2_regions") == "breast,neck")
head = [o for o in bpy.context.scene.objects if o.get("v2_region") == "head"]
if not head:
    raise RuntimeError("Missing checkpoint head")
before = {
    "headMinZ": min(v.co.z for o in head for v in o.data.vertices),
    "headMaxZ": max(v.co.z for o in head for v in o.data.vertices),
    "neckTopZ": max(v.co.z for v in body.data.vertices),
}
for ob in head:
    for v in ob.data.vertices:
        v.co.y += FORWARD
        v.co.z += RISE
    ob.data.update()
for v in body.data.vertices:
    w = weight(v.co.z)
    v.co.y += FORWARD*w
    v.co.z += RISE*w
body.data.update()
# Move the region boundary consistently; preserve native per-face region IDs.
boundary = body["neck_boundary_z"]
body["neck_boundary_z"] = boundary + RISE*weight(boundary)
body["neck_length_correction"] = RISE
for ob in bpy.context.scene.objects:
    if ob.type == "MESH":
        ob["v2_stage"] = "primary-03: owner-requested visible neck; NOT ACCEPTED"
scene = bpy.context.scene
scene["v2_stage"] = "primary-03: UNREVIEWED; visible neck correction"
scene["v2_owner_direction"] = OWNER
after = {
    "headMinZ": min(v.co.z for o in head for v in o.data.vertices),
    "headMaxZ": max(v.co.z for o in head for v in o.data.vertices),
    "neckTopZ": max(v.co.z for v in body.data.vertices),
}
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "primary-03.blend"), compress=True)
bpy.ops.object.select_all(action="DESELECT")
objects = [o for o in scene.objects if o.type == "MESH"]
for ob in objects:
    ob.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.export_scene.gltf(
    filepath=str(OUT / "primary-03.glb"), export_format="GLB", use_selection=True,
    export_animations=False, export_cameras=False, export_lights=False,
    export_extras=True, export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files = []
for p in (OUT / "primary-03.blend", OUT / "primary-03.glb"):
    files.append({"path": str(p.relative_to(ROOT)), "bytes": p.stat().st_size,
                  "sha256": hashlib.sha256(p.read_bytes()).hexdigest()})
candidate = {"schemaVersion": 1, "id": "forms-primary-03",
             "label": "Visible neck correction 03 — UNREVIEWED / NOT ACCEPTED",
             "era": "builder", **files[1], "source": "v2/model/blockout/build-primary-03.py",
             "transform": "identity", "pose": "Static native default frame 0; no animation"}
(OUT.parent / "primary-03.json").write_text(json.dumps(candidate, indent=2) + "\n")
receipt = {
    "status": "UNREVIEWED / silhouette continuation gate NOT CLEARED",
    "ownerDirection": OWNER, "files": files, "donorSha256": DONOR_PIN,
    "parentInput": {"path": str(PARENT.relative_to(ROOT)), "sha256": PARENT_PIN},
    "nativeFrame": scene.frame_current,
    "sourceSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
    "meshCount": len(objects), "before": before, "after": after,
    "correction": {"headRiseMetres": RISE, "headForwardMetres": FORWARD,
                   "neckBlendBaseZ": BASE, "neckBlendTopZ": TOP},
    "preserved": ["Head shape", "Torso vertices at/below 1.34 m", "Both shields",
                  "Legs and feet", "Diagnostic materials", "Frozen camera contract"],
    "limitations": ["More visible neck requested by owner; not final likeness acceptance",
                    "No layers, asymmetric repair seam, rigging or era finishing",
                    "Total bird height increases; framing is deliberately not fitted"],
}
(OUT / "primary-03-build.json").write_text(json.dumps(receipt, indent=2) + "\n")
print("PRIMARY_RECEIPT_WRITTEN", OUT / "primary-03-build.json", flush=True)
