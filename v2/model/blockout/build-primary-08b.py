"""One bounded checkpoint-08 correction: restore volume, extend legs downward.

Keeps the failed first 08, original head/neck, camera and source annotation.
Hip depth as a fraction of torso height is reported as an unresolved mismatch.
"""
import ast
import hashlib
import json
import math
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
PARENT = OUT / "primary-08.blend"
PARENT_PIN = "93e50ab2353aa424e092a245fee21e6e65d741914b02d2a1273d0edbdc6631c4"
HELPER = OUT.parent / "build-primary-08.py"
HELPER_PIN = "12a4f560de7ccb21ab0df26afb7528205f3ba32f83cf1cc9633d3b8156a09a52"
ART_PIN = "bdeb8dae5034609a502d737afaf6e648bf6e95d95f3121b031b657c6595b84ef"
if Path(bpy.data.filepath).resolve() != PARENT or hashlib.sha256(PARENT.read_bytes()).hexdigest() != PARENT_PIN:
    raise RuntimeError("Requires preserved first checkpoint-08 native")
if hashlib.sha256(HELPER.read_bytes()).hexdigest() != HELPER_PIN:
    raise RuntimeError("Pinned geometry helper changed")
if any((OUT / ("primary-08b"+s)).exists() for s in (".blend", ".glb")):
    raise RuntimeError("Never overwrite checkpoint evidence")
scene = bpy.context.scene
body = next(o for o in scene.objects if o.get("v2_region") == "breast")
dark = body.data.materials[0]
clay = next(o for o in scene.objects if o.get("v2_region") == "head").data.materials[0]
# Reuse only the three pinned function definitions, never execute prior builder.
tree = ast.parse(HELPER.read_text())
helpers = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name in ("samples", "shell", "cylinder")]
assert len(helpers) == 3
exec(compile(ast.Module(body=helpers, type_ignores=[]), str(HELPER), "exec"), globals())
neck_rings = []
for i in range(0, len(body.data.vertices), 64):
    ring = [tuple(v.co) for v in body.data.vertices[i:i+64]]
    if ring[0][2] >= 1.38-1e-6:
        neck_rings.append(ring)
for ob in list(scene.objects):
    if ob == body or ob.get("v2_leg_subregion") in ("hip", "thigh"):
        bpy.data.objects.remove(ob, do_unlink=True)
profile = [(.90, -.10, .20, .10), (.97, -.25, .38, .28),
           (1.05, -.39, .34, .34), (1.14, -.49, .28, .36),
           (1.23, -.52, .28, .37), (1.31, -.49, .28, .34),
           (1.38, -.35, .28, .25)]
rings = []
for z, front, back, rx in samples(profile)[:-1]:
    cy, ry = (front+back)/2, (back-front)/2
    rings.append([(rx*math.sin(j*math.tau/64), cy-ry*math.cos(j*math.tau/64), z)
                  for j in range(64)])
body = shell("V2 primary | restored D volume and raised belly", "breast", rings+neck_rings, dark)
body["v2_regions"] = "breast,neck,pelvis,rear-bustle"
body["neck_boundary_z"] = 1.40
regions = body.data.attributes.new(name="v2_neck_region", type="INT", domain="FACE")
for p in body.data.polygons:
    regions.data[p.index].value = int(sum(body.data.vertices[i].co.z for i in p.vertices)/len(p.vertices) > 1.40)
previous = json.loads((OUT / "primary-08-build.json").read_text())
lower_names = previous["remappedLowerLegObjects"]


def lower_z(z):
    if z <= .105:
        return z-.20
    if z <= .50:
        return -.095+(z-.105)/.395*.445
    return .35+(z-.50)/.33*.33


for name in lower_names:
    ob = bpy.data.objects[name]
    for v in ob.data.vertices:
        v.co.z = lower_z(v.co.z)
    ob.data.update()
for ob in scene.objects:
    if str(ob.get("v2_region", "")).startswith("wing."):
        for v in ob.data.vertices:
            v.co.z = .40+(v.co.z-.55)/(1.43-.55)*(1.43-.40)
        ob.data.update()
pivots = {}
for label, sign in (("left", -1), ("right", 1)):
    hip, knee = Vector((sign*.29, .14, .90)), Vector((sign*.27, -.22, .68))
    pivots[label] = {"hip": list(hip), "knee": list(knee),
                     "ankle": [sign*.278, .005, .35]}
    for offset, radius, depth in ((0, .075, .035), (.018, .063, .010), (.024, .04, .010)):
        c = hip+Vector((sign*offset, 0, 0))
        cylinder("V2 primary | "+label+" concealed hip "+str(offset),
                 c-Vector((depth/2, 0, 0)), c+Vector((depth/2, 0, 0)), radius, label, "hip")
    axis = (knee-hip).normalized()
    u = Vector((1, 0, 0));u = (u-axis*u.dot(axis)).normalized()
    v = axis.cross(u).normalized()
    cylinder("V2 primary | "+label+" thick thigh core", hip, knee, .078, label, "thigh")
    for j in range(4):
        offset = .08*(math.cos(j*math.tau/4)*u+math.sin(j*math.tau/4)*v)
        cylinder("V2 primary | "+label+" thick thigh bundle "+str(j),
                 hip+offset, knee+offset, .05, label, "thigh")
objects = [o for o in scene.objects if o.type == "MESH"]
for ob in objects:
    ob["v2_stage"] = "checkpoint-08 bounded correction: NOT ACCEPTED"
minimum_z = min(v.co.z for o in objects for v in o.data.vertices)
maximum_z = max(v.co.z for o in objects for v in o.data.vertices)
height = maximum_z-minimum_z
metrics = {"geometryFloorZ": -.20, "minimumFootZ": minimum_z, "maximumZ": maximum_z,
           "totalHeight": height, "bellyMinimumZ": .90, "hipPivotZ": .90,
           "bellyToToeFraction": (.90-minimum_z)/height,
           "hipDownTorsoFraction": (1.40-.90)/(1.40-.90),
           "hip60PercentTargetMet": False, "torsoMaxWidth": .74,
           "thighBundleDiameter": .26, "thighToTorsoWidth": .26/.74,
           "ankleZ": .35, "ankleFractionDownVisibleLeg": (.90-.35)/(.90-minimum_z),
           "wingTipZ": .40}
scene["v2_stage"] = "checkpoint-08 bounded correction; UNREVIEWED"
scene["v2_geometry_floor_z"] = -.20
scene["v2_constraint_gap"] = "Belly at hip height and hip 60% down torso not simultaneously satisfied; 60% target unresolved"
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "primary-08b.blend"), compress=True)
bpy.ops.object.select_all(action="DESELECT")
for ob in objects:
    ob.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.export_scene.gltf(
    filepath=str(OUT / "primary-08b.glb"), export_format="GLB", use_selection=True,
    export_animations=False, export_cameras=False, export_lights=False,
    export_extras=True, export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files = []
for p in (OUT / "primary-08b.blend", OUT / "primary-08b.glb"):
    files.append({"path": str(p.relative_to(ROOT)), "bytes": p.stat().st_size,
                  "sha256": hashlib.sha256(p.read_bytes()).hexdigest()})
candidate = {"schemaVersion": 1, "id": "forms-primary-08b",
             "label": "Checkpoint 08 bounded volume correction — UNREVIEWED / NOT ACCEPTED",
             "era": "builder", **files[1], "source": "v2/model/blockout/build-primary-08b.py",
             "transform": "identity", "pose": "Static frame 0; geometry feet lowered 0.20 m; no root shift"}
(OUT.parent / "primary-08b.json").write_text(json.dumps(candidate, indent=2)+"\n")
receipt = {"status": "UNREVIEWED / NOT ACCEPTED; hip-depth constraint remains unresolved",
           "files": files, "donorSha256": previous["donorSha256"],
           "parentInput": {"path": str(PARENT.relative_to(ROOT)), "sha256": PARENT_PIN},
           "helperInput": {"path": str(HELPER.relative_to(ROOT)), "sha256": HELPER_PIN},
           "sourceSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
           "visualAuthority": {"path": "public/social-preview.png", "sha256": ART_PIN},
           "metrics": metrics, "pivots": pivots, "torsoGuides": profile,
           "meshCount": len(objects), "nativeFrame": scene.frame_current,
           "remappedLowerLegObjects": lower_names,
           "preserved": ["Exact head/beak/neck geometry", "Native root identity", "Frozen cameras",
                         "No tail", "Foot shape translated downward only below prior Z=.105"],
           "limitations": ["One bounded correction only; do not iterate blindly",
                           "Hip 60%-down target unresolved; not a passed checkpoint",
                           "Feet intentionally lower in geometry, not camera/root fitting",
                           "No layers, finish, rigging, mechanics or engineering approval"]}
(OUT / "primary-08b-build.json").write_text(json.dumps(receipt, indent=2)+"\n")
print("PRIMARY_RECEIPT_WRITTEN", OUT / "primary-08b-build.json", flush=True)
